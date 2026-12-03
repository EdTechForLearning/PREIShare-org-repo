export interface SavedProperty {
  /** DATABASE field: unique identifier for the saved_properties row. */
  readonly id: string;

  /** DATABASE field: identifier of the user who saved the listing. */
  readonly user_id: string;

  /** DATABASE field: identifier of the saved property listing. */
  readonly property_id: string;

  /** DATABASE field: when this listing was saved. */
  readonly created_at: string;

  /**
   * SCREEN fields: listing details joined from the related listing for display.
   * These are not additional columns in the saved_properties database table.
   */
  listing: {
    title: string;
    description: string;
    location: string | null;
  };
}
