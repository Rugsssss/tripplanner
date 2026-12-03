import {
  Plane,
  Compass,
  Camera,
  Mountain,
  Map,
  Backpack,
  Globe,
  Tent,
  Palmtree,
  Navigation,
} from "lucide-react";

export const AVATARS = {
  plane: Plane,
  compass: Compass,
  camera: Camera,
  mountain: Mountain,
  map: Map,
  backpack: Backpack,
  globe: Globe,
  tent: Tent,
  palmtree: Palmtree,
  navigation: Navigation,
};

export type AvatarName = keyof typeof AVATARS;