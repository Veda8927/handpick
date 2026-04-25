export interface ServiceGroup {
  id: string;
  provider_id: string;
  name: string;
  sort_order: number;
}

export interface ServiceTag {
  id: string;
  slug: string;
  label: string;
  vertical: string;
  synonyms: string[];
  sort_order: number;
  active: boolean;
}

export interface ServiceTagAssignment {
  service_id: string;
  tag_id: string;
}

export const MAX_TAGS_PER_SERVICE = 3;
export const MIN_TAGS_PER_SERVICE = 1;
export const MAX_GROUP_NAME_LEN = 40;
