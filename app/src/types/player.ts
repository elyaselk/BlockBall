export interface Player {
  id: string;
  name: string;
  overall: number;
  price: number
}

export interface PlayerCard extends Player {
  inTeam?: boolean;
}

export interface Pack {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
  guaranteed: string[];
}