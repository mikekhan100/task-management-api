import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
    createTeam,
    getMyTeams,
    getTeamById,
    addTeamMember,
} from '../controllers/teamController';

const router = Router();

// All team routes require authentication
router.use(authenticate);

router.post('/', createTeam);
router.get('/', getMyTeams);
router.get('/:id', getTeamById);
router.post('/:id/members', addTeamMember);

export default router;