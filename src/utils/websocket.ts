import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { verifyToken } from './auth';

export const setupWebSocket = (httpServer: HttpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: '*', // In production, specify your frontend URL
            methods: ['GET', 'POST'],
        },
    });

    // Authentication middleware for WebSocket
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication error'));
        }

        try {
            const decoded = verifyToken(token);
            socket.data.userId = decoded.userId;
            next();
        } catch (error) {
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`User ${socket.data.userId} connected`);

        // Join team rooms
        socket.on('join-team', (teamId: number) => {
            socket.join(`team-${teamId}`);
            console.log(`User ${socket.data.userId} joined team ${teamId}`);
        });

        // Leave team rooms
        socket.on('leave-team', (teamId: number) => {
            socket.leave(`team-${teamId}`);
            console.log(`User ${socket.data.userId} left team ${teamId}`);
        });

        socket.on('disconnect', () => {
            console.log(`User ${socket.data.userId} disconnected`);
        });
    });

    return io;
};

// Helper function to emit task updates
export const emitTaskUpdate = (io: Server, teamId: number, event: string, data: any) => {
    io.to(`team-${teamId}`).emit(event, data);
};