import { fallbackVehicleImage, type VehicleRow } from "@/lib/garage-data";
import { useSignedUrl } from "@/lib/api";

export function VehicleImage({
  v,
  className,
  width,
  height,
}: {
  v: VehicleRow;
  className?: string;
  width?: number;
  height?: number;
}) {
  const path = v.image_url;
  // Treat only paths that don't start with http(s):// or "/" as Supabase storage paths.
  const isStoragePath = !!path && !/^https?:\/\//.test(path) && !path.startsWith("/");
  const { data: signed } = useSignedUrl("vehicle-images", isStoragePath ? path : null);
  const src = isStoragePath ? signed ?? "" : path ?? fallbackVehicleImage(v.name);
  return (
    <img
      src={src || fallbackVehicleImage(v.name)}
      alt={v.name}
      width={width}
      height={height}
      loading="lazy"
      className={className}
    />
  );
}