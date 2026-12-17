import { getImageProps } from "next/image";

/**
 * Single 2x optimised address: `next/image`'s srcset and style cost ~400 bytes
 * per image, the largest item in long lists.
 */
export function LightImage({
  src,
  alt,
  width,
  height,
  immediate = false,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Above the fold: loaded right away rather than on approach. */
  immediate?: boolean;
  className?: string;
}) {
  const { props } = getImageProps({ src, alt, width, height });
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Next optimiser address, without srcset (see above)
    <img
      src={props.src}
      alt={alt}
      width={width}
      height={height}
      loading={immediate ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
