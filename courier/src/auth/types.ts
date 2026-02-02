export type UserProfile = {
  id: number;
  email: string;
  role: "courier";
};

export type AuthResponse = {
  access: string;
  refresh: string;
  user: UserProfile;
};
