export type Coordinates = {
  lat: number;
  lng: number;
};

export type GateType = 'start' | 'finish';

export type Gate = {
  id: string;
  name: string;
  city: string;
  location: Coordinates;
  type: GateType;
  createdBy: string;
};

export type RunTime = {
  id: string;
  userId: string;
  userName: string;
  gateStartId: string;
  gateFinishId: string;
  elapsedMs: number;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
};
