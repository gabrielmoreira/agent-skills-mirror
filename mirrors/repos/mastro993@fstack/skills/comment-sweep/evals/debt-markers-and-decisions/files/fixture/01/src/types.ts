export interface Item {
  id: string;
  title: string;
}

export interface Page {
  items: Item[];
  next: string | null;
}
