import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown } | null;
  if (!input || typeof input.userId !== 'string' || typeof input.teamId !== 'string' ||
      typeof input.type !== 'string' || typeof input.minutes !== 'number') {
    throw httpError('Invalid activity input', 400);
  }
  if (!mongoose.isValidObjectId(input.userId) || !mongoose.isValidObjectId(input.teamId) ||
      input.minutes < 1 || !input.type.trim()) {
    throw httpError('Invalid activity input', 400);
  }
  const [user, team] = await Promise.all([
    User.findById(input.userId).lean(),
    Team.findById(input.teamId).lean(),
  ]);
  if (!user || !team) throw httpError('User or team not found', 404);

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input as { name?: unknown; mascot?: unknown; members?: unknown } | null;
  if (!input || typeof input.name !== 'string' || !input.name.trim()) {
    throw httpError('Team name is required', 400);
  }
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) {
    throw httpError('Team mascot is required', 400);
  }

  const members = Array.isArray(input.members)
    ? input.members.filter((member): member is string => typeof member === 'string' && mongoose.isValidObjectId(member))
    : [];
  const team = await Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members,
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase().trim() }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const workouts = await Workout.find().lean();
  if (!workouts.length) return [];

  const goal = user.fitnessGoal?.toLowerCase();
  const activityType = recentActivity?.type?.toLowerCase();
  const preferredFocus = workouts.find((workout) => workout.focus.toLowerCase() === goal)
    ? goal
    : workouts.find((workout) => workout.focus.toLowerCase() === activityType)
      ? activityType
      : goal ?? activityType;

  const matching = workouts.filter((workout) => workout.focus.toLowerCase() === preferredFocus);
  const suggested = matching[0] ?? workouts[0];
  return [{
    ...suggested,
    reason: goal
      ? `Matches your ${goal} goal${recentActivity ? ` and recent ${recentActivity.type} activity` : ''}.`
      : recentActivity
        ? `Matches your recent ${recentActivity.type} activity.`
        : 'Recommended from available workouts.',
  }];
}

export { User };
