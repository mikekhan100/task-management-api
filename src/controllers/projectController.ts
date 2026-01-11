import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { z } from 'zod';

const createProjectSchema = z.object({
    teamId: z.number(),
    name: z.string().min(1, "Project name is required"),
    description: z.string().optional(),
});

const updateProjectSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
});

export const createProject = async (req: Request, res: Response) => {
    try {
        const { teamId, name, description } = createProjectSchema.parse(req.body);
        const userId = req.userId!;

        // Check if user is a member of the team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        // Only admins and members can create projects (not viewers)
        if (membership.role === 'VIEWER') {
            return res.status(403).json({ error: 'Viewers cannot create projects' });
        }

        const project = await prisma.project.create({
            data: {
                teamId,
                name,
                description,
                createdBy: userId,
            },
            include: {
                team: {
                    select: { id: true, name: true },
                },
                creator: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        res.status(201).json(project);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Create project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getTeamProjects = async (req: Request, res: Response) => {
    try {
        const teamId = parseInt(req.params.teamId);
        const userId = req.userId!;

        // Check if user is a member of the team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        const projects = await prisma.project.findMany({
            where: { teamId },
            include: {
                creator: {
                    select: { id: true, name: true, email: true },
                },
                _count: {
                    select: { tasks: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(projects);
    } catch (error) {
        console.error('Get projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getProjectById = async (req: Request, res: Response) => {
    try {
        const projectId = parseInt(req.params.id);
        const userId = req.userId!;

        const project = await prisma.project.findUnique({
            where: { id: projectId },
            include: {
                team: {
                    select: { id: true, name: true },
                },
                creator: {
                    select: { id: true, name: true, email: true },
                },
                tasks: {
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
                },
            },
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

        res.json(project);
    } catch (error) {
        console.error('Get project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateProject = async (req: Request, res: Response) => {
    try {
        const projectId = parseInt(req.params.id);
        const userId = req.userId!;
        const updates = updateProjectSchema.parse(req.body);

        const project = await prisma.project.findUnique({
            where: { id: projectId },
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Check if user is admin or member (not viewer)
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: project.teamId,
                userId,
                role: { in: ['ADMIN', 'MEMBER'] },
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        const updatedProject = await prisma.project.update({
            where: { id: projectId },
            data: updates,
            include: {
                team: {
                    select: { id: true, name: true },
                },
                creator: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        res.json(updatedProject);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Update project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteProject = async (req: Request, res: Response) => {
    try {
        const projectId = parseInt(req.params.id);
        const userId = req.userId!;

        const project = await prisma.project.findUnique({
            where: { id: projectId },
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Only team admins can delete projects
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId: project.teamId,
                userId,
                role: 'ADMIN',
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Only team admins can delete projects' });
        }

        await prisma.project.delete({
            where: { id: projectId },
        });

        res.json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Delete project error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};