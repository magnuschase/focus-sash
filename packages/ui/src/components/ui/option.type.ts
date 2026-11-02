/** Option shapes shared by select-like inputs. */
export type ComboOption = { label: string; value: string; disabled?: boolean };
export type ComboGroup = { heading: string; options: ComboOption[] };
