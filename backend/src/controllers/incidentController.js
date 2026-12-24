import Incident from "../models/Incident.js";

const VALID_STATUSES = ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"];

// GET /api/incidents?status=&severity=&search=
export const getIncidents = async (req, res, next) => {
  try {
    const { status, severity, search } = req.query;
    const filter = {};

    if (status) filter.status = status.toUpperCase();
    if (severity) filter.severity = severity.toUpperCase();
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { service: { $regex: search, $options: "i" } },
        { summary: { $regex: search, $options: "i" } },
      ];
    }

    const incidents = await Incident.find(filter)
      .populate("linkedRunbook", "title service")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: incidents.length, data: incidents });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/stats
export const getStats = async (req, res, next) => {
  try {
    const [total, active, resolvedIncidents, bySeverity] = await Promise.all([
      Incident.countDocuments(),
      Incident.countDocuments({ status: { $ne: "RESOLVED" } }),
      Incident.find({ status: "RESOLVED", durationMinutes: { $ne: null } }).select(
        "durationMinutes"
      ),
      Incident.aggregate([
        { $group: { _id: "$severity", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const avgMttrMinutes =
      resolvedIncidents.length > 0
        ? Math.round(
            resolvedIncidents.reduce((sum, inc) => sum + inc.durationMinutes, 0) /
              resolvedIncidents.length
          )
        : 0;

    res.json({
      success: true,
      data: {
        total,
        active,
        resolved: total - active,
        avgMttrMinutes,
        bySeverity: bySeverity.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/:id
export const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id).populate("linkedRunbook");
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

// POST /api/incidents
export const createIncident = async (req, res, next) => {
  try {
    const { title, service, severity, summary, linkedRunbook, author } = req.body;

    const incident = await Incident.create({
      title,
      service,
      severity,
      summary,
      linkedRunbook: linkedRunbook || null,
      status: "INVESTIGATING",
      timeline: [
        {
          status: "INVESTIGATING",
          note: "Incident opened and initial investigation started.",
          author: author || "On-Call Engineer",
        },
      ],
    });

    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

// PUT /api/incidents/:id
export const updateIncident = async (req, res, next) => {
  try {
    const { title, service, severity, summary, rootCause, actionItems, linkedRunbook } =
      req.body;

    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      { title, service, severity, summary, rootCause, actionItems, linkedRunbook },
      { new: true, runValidators: true }
    ).populate("linkedRunbook");

    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

// POST /api/incidents/:id/timeline
export const addTimelineEvent = async (req, res, next) => {
  try {
    const { status, note, author } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    if (!note || !note.trim()) {
      res.status(400);
      throw new Error("Timeline note is required");
    }

    const nextStatus = status ? status.toUpperCase() : incident.status;
    if (!VALID_STATUSES.includes(nextStatus)) {
      res.status(400);
      throw new Error(`Invalid status. Allowed: ${VALID_STATUSES.join(", ")}`);
    }

    incident.status = nextStatus;
    incident.timeline.push({
      status: nextStatus,
      note: note.trim(),
      author: author?.trim() || "On-Call Engineer",
    });

    if (nextStatus === "RESOLVED" && !incident.resolvedAt) {
      incident.resolvedAt = new Date();
      const diffMs = incident.resolvedAt - incident.createdAt;
      incident.durationMinutes = Math.max(1, Math.round(diffMs / 60000));
    } else if (nextStatus !== "RESOLVED") {
      incident.resolvedAt = null;
      incident.durationMinutes = null;
    }

    await incident.save();
    await incident.populate("linkedRunbook");

    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/:id/postmortem
export const getPostmortemMarkdown = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id).populate("linkedRunbook");
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    const timelineLines = incident.timeline
      .map(
        (ev) =>
          `- **${new Date(ev.timestamp).toISOString()}** [${ev.status}] (${ev.author}): ${ev.note}`
      )
      .join("\n");

    const actionLines =
      incident.actionItems?.length > 0
        ? incident.actionItems.map((item) => `- [ ] ${item}`).join("\n")
        : "- [ ] Document follow-up preventive measures";

    const markdown = `# Postmortem: ${incident.title}

- **Service:** ${incident.service}
- **Severity:** ${incident.severity}
- **Status:** ${incident.status}
- **Opened:** ${new Date(incident.createdAt).toISOString()}
- **Resolved:** ${incident.resolvedAt ? new Date(incident.resolvedAt).toISOString() : "Ongoing"}
- **Duration (MTTR):** ${incident.durationMinutes ? `${incident.durationMinutes} min` : "N/A"}
- **Linked Runbook:** ${incident.linkedRunbook ? incident.linkedRunbook.title : "None"}

## Summary
${incident.summary}

## Root Cause
${incident.rootCause || "_Pending investigation._"}

## Timeline
${timelineLines}

## Follow-Up Action Items
${actionLines}
`;

    res.json({ success: true, data: { markdown } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/incidents/:id
export const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    res.json({ success: true, message: "Incident deleted" });
  } catch (err) {
    next(err);
  }
};