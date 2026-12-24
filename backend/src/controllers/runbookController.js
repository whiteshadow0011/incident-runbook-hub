import Runbook from "../models/Runbook.js";

// GET /api/runbooks?service=&search=
export const getRunbooks = async (req, res, next) => {
  try {
    const { service, search } = req.query;
    const filter = {};

    if (service) filter.service = service.toLowerCase();
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ];
    }

    const runbooks = await Runbook.find(filter).sort({ updatedAt: -1 });
    res.json({ success: true, count: runbooks.length, data: runbooks });
  } catch (err) {
    next(err);
  }
};

// GET /api/runbooks/:id
export const getRunbookById = async (req, res, next) => {
  try {
    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      res.status(404);
      throw new Error("Runbook not found");
    }
    res.json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
};

// POST /api/runbooks
export const createRunbook = async (req, res, next) => {
  try {
    const { title, service, description, tags, steps } = req.body;
    const formattedSteps = (steps || []).map((step, index) => ({
      order: index + 1,
      instruction: step.instruction,
      command: step.command || "",
      completed: false,
    }));

    const runbook = await Runbook.create({
      title,
      service,
      description,
      tags: tags || [],
      steps: formattedSteps,
    });

    res.status(201).json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/runbooks/:id/steps/:stepId
export const toggleRunbookStep = async (req, res, next) => {
  try {
    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      res.status(404);
      throw new Error("Runbook not found");
    }

    const step = runbook.steps.id(req.params.stepId);
    if (!step) {
      res.status(404);
      throw new Error("Step not found");
    }

    step.completed = typeof req.body.completed === "boolean" ? req.body.completed : !step.completed;
    await runbook.save();

    res.json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
};

// POST /api/runbooks/:id/reset
export const resetRunbookSteps = async (req, res, next) => {
  try {
    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      res.status(404);
      throw new Error("Runbook not found");
    }

    runbook.steps.forEach((step) => {
      step.completed = false;
    });
    await runbook.save();

    res.json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/runbooks/:id
export const deleteRunbook = async (req, res, next) => {
  try {
    const runbook = await Runbook.findByIdAndDelete(req.params.id);
    if (!runbook) {
      res.status(404);
      throw new Error("Runbook not found");
    }
    res.json({ success: true, message: "Runbook deleted" });
  } catch (err) {
    next(err);
  }
};