export interface Property {
  id: string;
  city: string;
  street: string;
  state: string;
  zipCode: string;
  lat: number;
  long: number;
  weatherData: any;
  createdAt: string;
  allPK?: "ALL";
}
export type SortDirection = "ASC" | "DESC";
export type PropertListQueryPayload = {
  filter?: { city?: string; state?: string; zipCode?: string };
  sortDirection?: SortDirection;
  limit?: number;
  nextToken?: string | null;
};
export type PropertyListResponse = {
  items: Property[];
  nextToken?: string | null;
};

export interface PropertyRepository {
  get(id: string): Promise<Property | null>;
  list(input: PropertListQueryPayload): Promise<PropertyListResponse>;
  create(p: Property): Promise<Property>;
  delete(id: string): Promise<boolean>;
}
