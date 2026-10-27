// Tickets marked as this type are for an individual's own use and are
// hidden from the main tickets table and dashboard stats by default —
// they only surface when explicitly filtered/searched for.
export const PERSONAL_TICKET_TYPE = "Personal";

export const isPersonalTicket = (ticket) => {
  const type = ticket?.ticket_type ?? ticket?.type;
  return (type || "").toLowerCase() === PERSONAL_TICKET_TYPE.toLowerCase();
};
