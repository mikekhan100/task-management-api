import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
    createProject,
    getTeamProjects,
    getProjectById,
    updateProject,
    deleteProject,
} from '../controllers/projectController';

const router = Router();

// All project routes require authentication
router.use(authenticate);

router.post('/', createProject);
router.get('/team/:teamId', getTeamProjects);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;