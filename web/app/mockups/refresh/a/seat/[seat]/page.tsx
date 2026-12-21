import { devOnly } from "../../../data";
import SeatA from "../../SeatA";

export default async function SeatScreenA({ params }: { params: Promise<{ seat: string }> }) {
  devOnly();
  return <SeatA slug={(await params).seat} lang="en" />;
}
