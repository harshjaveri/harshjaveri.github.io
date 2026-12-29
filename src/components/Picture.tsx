/** Project artwork in two sizes. Files: public/work/<name>-800.webp and -1600.webp */
export const Picture = ({ name, alt, sizes, eager }: { name: string; alt: string; sizes: string; eager?: boolean }) => (
  <img src={`./work/${name}-800.webp`} srcSet={`./work/${name}-800.webp 800w, ./work/${name}-1600.webp 1600w`} sizes={sizes}
    width={1600} height={1200} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
)
