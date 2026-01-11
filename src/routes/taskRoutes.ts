import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
    createTask,
    getProjectTasks,
    getTaskById,
    updateTask,
    assignTask,
    deleteTask,
    getMyTasks,
} from '../controllers/taskController';

const router = Router();

// All task routes require authentication
router.use(authenticate);

router.post('/', createTask);
router.get('/my-tasks', getMyTasks);
router.get('/project/:projectId', getProjectTasks);
router.get('/:id', getTaskById);
router.put('/:id', updateTask);
router.put('/:id/assign', assignTask);
router.delete('/:id', deleteTask);

export default router;