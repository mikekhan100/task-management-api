import { io } from '../index';
import { emitTaskUpdate } from '../utils/websocket';
import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { z } from 'zod';

const createTaskSchema = z.object({
    projectId: z.number(),
    title: z.string().min(1, "Task title is required"),
    description: z.string().optional(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    dueDate: z.string().optional(), // ISO date string
    assigneeIds: z.array(z.number()).optional(),
});

const updateTaskSchema = z.object({
    title: z.string().min(1).optional(),
    description: z.string().optional(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    dueDate: z.string().nullable().optional(),
});

const assignTaskSchema = z.object({
    userIds: z.array(z.number()),
});

export const createTask = async (req: Request, res: Response) => {
    try {
        const { projectId, title, description, status, priority, dueDate, assigneeIds } =
            createTaskSchema.parse(req.body);
        const userId = req.userId!;

        // Get project and check permissions
        const project = await prisma.project.findUnique({
            where: { id: projectId },
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Check if user is a member of the project's team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: project.teamId,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        // Viewers cannot create tasks
        if (membership.role === 'VIEWER') {
            return res.status(403).json({ error: 'Viewers cannot create tasks' });
        }

        // Create task with optional assignments
        const task = await prisma.task.create({
            data: {
                projectId,
                title,
                description,
                status: status || 'TODO',
                priority: priority || 'MEDIUM',
                dueDate: dueDate ? new Date(dueDate) : null,
                createdBy: userId,
                assignments: assigneeIds ? {
                    create: assigneeIds.map(assigneeId => ({
                        userId: assigneeId,
                    })),
                } : undefined,
            },
            include: {
                creator: {
                    select: { id: true, name: true, email: true },
                },
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
                project: {
                    select: { id: true, name: true },
                },
            },
        });

    // Emit WebSocket event
    emitTaskUpdate(io, project.teamId, 'task-created', task);
    res.status(201).json(task);

    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Create task error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getProjectTasks = async (req: Request, res: Response) => {
    try {
        const projectId = parseInt(req.params.projectId);
        const userId = req.userId!;

        // Get project and check permissions
        const project = await prisma.project.findUnique({
            where: { id: projectId },
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Check if user is a member of the project's team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: project.teamId,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        const tasks = await prisma.task.findMany({
            where: { projectId },
            include: {
                creator: {
                    select: { id: true, name: true },
                },
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(tasks);
    } catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getTaskById = async (req: Request, res: Response) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.userId!;

        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: {
                    include: {
                        team: true,
                    },
                },
                creator: {
                    select: { id: true, name: true, email: true },
                },
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
            },
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Check if user is a member of the task's team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: task.project.team.id,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        res.json(task);
    } catch (error) {
        console.error('Get task error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateTask = async (req: Request, res: Response) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.userId!;
        const updates = updateTaskSchema.parse(req.body);

        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: true,
            },
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Check if user is admin or member (not viewer)
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: task.project.teamId,
                userId,
                role: { in: ['ADMIN', 'MEMBER'] },
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        const updatedTask = await prisma.task.update({
            where: { id: taskId },
            data: {
                ...updates,
                dueDate: updates.dueDate !== undefined
                    ? (updates.dueDate === null ? null : new Date(updates.dueDate))
                    : undefined,
            },
            include: {
                creator: {
                    select: { id: true, name: true, email: true },
                },
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
                project: {
                    select: { id: true, name: true },
                },
            },
        });

        // Emit WebSocket event
        emitTaskUpdate(io, task.project.teamId, 'task-updated', updatedTask);

        res.json(updatedTask);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Update task error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const assignTask = async (req: Request, res: Response) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.userId!;
        const { userIds } = assignTaskSchema.parse(req.body);

        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: true,
            },
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Check if user is admin or member
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: task.project.teamId,
                userId,
                role: { in: ['ADMIN', 'MEMBER'] },
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        // Delete existing assignments
        await prisma.taskAssignment.deleteMany({
            where: { taskId },
        });

        // Create new assignments
        const assignments = await prisma.taskAssignment.createMany({
            data: userIds.map(assigneeId => ({
                taskId,
                userId: assigneeId,
            })),
        });

        // Fetch updated task
        const updatedTask = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
            },
        });

        // Emit WebSocket event
        emitTaskUpdate(io, task.project.teamId, 'task-assigned', updatedTask);

        res.json(updatedTask);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Assign task error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteTask = async (req: Request, res: Response) => {
    try {
        const taskId = parseInt(req.params.id);
        const userId = req.userId!;

        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: true,
            },
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Only team admins can delete tasks
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: task.project.teamId,
                userId,
                role: 'ADMIN',
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Only team admins can delete tasks' });
        }

        await prisma.task.delete({
            where: { id: taskId },
        });

        res.json({ message: 'Task deleted successfully' });
    } catch (error) {
        console.error('Delete task error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getMyTasks = async (req: Request, res: Response) => {
    try {
        const userId = req.userId!;

        const tasks = await prisma.task.findMany({
            where: {
                assignments: {
                    some: {
                        userId,
                    },
                },
            },
            include: {
                project: {
                    select: { id: true, name: true },
                },
                creator: {
                    select: { id: true, name: true },
                },
                assignments: {
                    include: {
                        user: {
                            select: { id: true, name: true },
                        },
                    },
                },
            },
            orderBy: { dueDate: 'asc' },
        });

        res.json(tasks);
    } catch (error) {
        console.error('Get my tasks error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};