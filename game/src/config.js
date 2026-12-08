// The night match: one fixed logical pitch, two original teams, a two minute match.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;
export const PITCH = { x: 90, y: 120, width: 1100, height: 500 };
export const GOAL = { mouth: 150, depth: 26, post: 5 };
export const BALL_RADIUS = 7;
export const PLAYER_RADIUS = 13;
export const TEAM_AZURE = 'azure';
export const TEAM_EMBER = 'ember';
export const TEAM_LABEL = { azure: 'AZC', ember: 'EMU' };
export const TEAM_NAME = { azure: 'Azure City', ember: 'Ember United' };
export const TEAM_COLOR = { azure: '#5BC0DE', ember: '#F97316' };
export const TEAM_TRIM = { azure: '#FFFFFF', ember: '#7C2D12' };

/** How fast a player runs, and how much faster a sprint is. */
export const PLAYER_SPEED = 215;
export const SPRINT_SPEED = 305;
export const SPRINT_DRAIN = 30;
export const SPRINT_REGEN = 16;
export const DRIBBLE_SPEED = 185;
export const SHOT_BASE = 400;
export const SHOT_EXTRA = 560;
export const PASS_SPEED = 430;
export const BALL_FRICTION = 1.15;
export const BALL_GRAVITY = 620;
export const SHOT_LIFT = 210;
export const GOAL_PAUSE = 2.6;
export const TACKLE_COOLDOWN = 0.6;
export const AI_SHOOT_RANGE = 330;
export const AI_SHOOT_ANGLE = 0.55;
