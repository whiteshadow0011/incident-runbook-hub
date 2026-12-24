import { Router } from "express";
import {
  getIncidents,
  getStats,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineEvent,
  getPostmortemMarkdown,
  deleteIncident,
} from "../controllers/incidentController.js";

const router = Router();

router.get("/stats", getStats);
router.route("/").get(getIncidents).post(createIncident);
router.route("/:id").get(getIncidentById).put(updateIncident).delete(deleteIncident);
router.post("/:id/timeline", addTimelineEvent);
router.get("/:id/postmortem", getPostmortemMarkdown);

export default router;