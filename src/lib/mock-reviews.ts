export type Review = {
  id: string;
  name: string;
  /** Profile photo URL; initials are shown when absent. */
  image: string | null;
  rating: number;
  body: string;
  /** ISO date. */
  createdAt: string;
};

const ago = (days: number, hours = 0) => new Date(Date.now() - (days * 24 + hours) * 3600_000).toISOString();

/** Placeholder reviews until the reviews table exists; shown on every product. */
export const MOCK_REVIEWS: Review[] = [
  { id: "r1", name: "Amaka Obi", image: null, rating: 5, body: "Fits true to size and feels even better in person. Wore them all day at a wedding with zero pain.", createdAt: ago(0, 3) },
  { id: "r2", name: "Tunde Bakare", image: null, rating: 4, body: "Great quality for the price. Delivery to Abuja took three days. Only wish the colour was a touch darker.", createdAt: ago(2) },
  { id: "r3", name: "Chioma Eze", image: null, rating: 5, body: "Second pair I've ordered. The stitching is clean and it has held up well after weeks of use.", createdAt: ago(5) },
  { id: "r4", name: "Ibrahim Musa", image: null, rating: 3, body: "Nice look, but runs slightly small. I'd go up half a size next time.", createdAt: ago(9) },
  { id: "r5", name: "Ngozi Adeyemi", image: null, rating: 5, body: "Love it! Got so many compliments the first day I wore it.", createdAt: ago(16) },
  { id: "r6", name: "Seun Alade", image: null, rating: 4, body: "Comfortable and light. Packaging was neat and it arrived a day early.", createdAt: ago(24) },
  { id: "r7", name: "Fatima Yusuf", image: null, rating: 5, body: "Exactly as pictured. Support answered my sizing question within minutes.", createdAt: ago(40) },
  { id: "r8", name: "Emeka Nwosu", image: null, rating: 4, body: "Solid build, good grip. Will be buying the black one next.", createdAt: ago(75) },
];
