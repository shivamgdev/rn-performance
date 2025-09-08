export type CharacterLite = {
  id: string;
  name: string;
  image: string;
  species: string;
  status: string;
};

export type CharactersResponse = {
  characters: {
    info: { next: number | null };
    results: CharacterLite[];
  };
};

export type CharacterDetail = {
  character: {
    id: string;
    name: string;
    image: string;
    species: string;
    status: string;
    gender: string;
    origin: { name: string };
    location: { name: string };
  };
};
