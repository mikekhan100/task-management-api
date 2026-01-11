import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { z } from 'zod';

const createTeamSchema = z.object({
    name: z.string().min(1, "Team name is required"),
    description: z.string().optional(),
});

const addMemberSchema = z.object({
    userId: z.number(),
    role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']),
});

export const createTeam = async (req: Request, res: Response) => {
    try {
        const { name, description } = createTeamSchema.parse(req.body);
        const userId = req.userId!;

        const team = await prisma.team.create({
            data: {
                name,
                description,
                memberships: {
                    create: {
                        userId,
                        role: 'ADMIN', // Creator becomes admin
                    },
                },
            },
            include: {
                memberships: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
            },
        });

        res.status(201).json(team);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Create team error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getMyTeams = async (req: Request, res: Response) => {
    try {
        const userId = req.userId!;

        const teams = await prisma.team.findMany({
            where: {
                memberships: {
                    some: {
                        userId,
                    },
                },
            },
            include: {
                memberships: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
                _count: {
                    select: { projects: true },
                },
            },
        });

        res.json(teams);
    } catch (error) {
        console.error('Get teams error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getTeamById = async (req: Request, res: Response) => {
    try {
        const teamId = parseInt(req.params.id);
        const userId = req.userId!;

        // Check if user is a member of this team
        const membership = await prisma.teamMembership.findFirst({
            where: {
                teamId,
                userId,
            },
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this team' });
        }

        const team = await prisma.team.findUnique({
            where: { id: teamId },
            include: {
                memberships: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
                projects: {
                    select: {
                        id: true,
                        name: true,
                        description: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!team) {
            return res.status(404).json({ error: 'Team not found' });
        }

        res.json(team);
    } catch (error) {
        console.error('Get team error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const addTeamMember = async (req: Request, res: Response) => {
    try {
        const teamId = parseInt(req.params.id);
        const currentUserId = req.userId!;
        const { userId, role } = addMemberSchema.parse(req.body);

        // Check if current user is an admin of this team
        const currentUserMembership = await prisma.teamMembership.findFirst({
            where: {
                teamId,
                userId: currentUserId,
                role: 'ADMIN',
            },
        });

        if (!currentUserMembership) {
            return res.status(403).json({ error: 'Only team admins can add members' });
        }

        // Check if user already exists
        const userExists = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!userExists) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Check if already a member
        const existingMembership = await prisma.teamMembership.findFirst({
            where: {
                teamId,
                userId,
            },
        });

        if (existingMembership) {
            return res.status(400).json({ error: 'User is already a member' });
        }

        const membership = await prisma.teamMembership.create({
            data: {
                teamId,
                userId,
                role,
            },
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
            },
        });

        res.status(201).json(membership);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: error.issues });
        }
        console.error('Add member error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};