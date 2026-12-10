import { Loader } from "@/components/loader";

export default function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Loader variant="section" />
    </div>
  );
}
