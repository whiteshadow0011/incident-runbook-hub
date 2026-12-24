import { Router } from "express";
import {
  getRunbooks,
  getRunbookById,
  createRunbook,
  toggleRunbookStep,
  resetRunbookSteps,
  deleteRunbook,
} from "../controllers/runbookController.js";

const router = Router();

router.route("/").get(getRunbooks).post(createRunbook);
router.route("/:id").get(getRunbookById).delete(deleteRunbook);
router.patch("/:id/steps/:stepId", toggleRunbookStep);
router.post("/:id/reset", resetRunbookSteps);

export default router;