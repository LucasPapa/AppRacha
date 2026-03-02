import type { Gate, RunTime, User } from './types';

const USERS_KEY = 'apprache-users';
const GATES_KEY = 'apprache-gates';
const TIMES_KEY = 'apprache-times';

export const loadUsers = (): User[] => JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
export const saveUsers = (users: User[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

export const loadGates = (): Gate[] => JSON.parse(localStorage.getItem(GATES_KEY) ?? '[]');
export const saveGates = (gates: Gate[]) => localStorage.setItem(GATES_KEY, JSON.stringify(gates));

export const loadTimes = (): RunTime[] => JSON.parse(localStorage.getItem(TIMES_KEY) ?? '[]');
export const saveTimes = (times: RunTime[]) => localStorage.setItem(TIMES_KEY, JSON.stringify(times));
