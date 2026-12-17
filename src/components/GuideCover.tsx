import type { StudentGuide } from '../lib/guides'

export function GuideCover({
  cover,
  variant = 'card',
}: {
  cover: StudentGuide['cover']
  variant?: 'card' | 'hero'
}) {
  if (cover.kind === 'image') {
    return (
      <div
        className={`w-full overflow-hidden rounded-lg border border-[#ECE7F4] bg-[#F6F4FA] ${
          variant === 'hero' ? 'aspect-[16/9]' : 'aspect-[16/10]'
        }`}
      >
        <img
          src={cover.src}
          alt={variant === 'hero' ? cover.alt : ''}
          loading={variant === 'card' ? 'lazy' : undefined}
          className={`h-full w-full object-cover ${
            variant === 'card'
              ? 'transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100'
              : ''
          }`}
        />
      </div>
    )
  }

  return (
    <div
      className={`flex w-full items-center justify-center rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-4 ${
        variant === 'hero' ? 'min-h-52 sm:min-h-64' : 'aspect-[16/10]'
      }`}
    >
      <div className="flex h-full w-full items-center justify-center rounded-lg bg-[#330066] p-2">
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-md border border-[#E2DAEE] bg-white px-4 text-center ${
            variant === 'hero' ? 'py-8' : 'py-4'
          }`}
        >
          <span
            className={`font-display font-bold text-[#330066] ${
              variant === 'hero' ? 'text-3xl sm:text-4xl' : 'text-2xl'
            }`}
          >
            {cover.heading}
          </span>
          <span className="mt-1 font-mono text-xs font-semibold text-[#4B3D60]">
            {cover.sublabel}
          </span>
        </div>
      </div>
    </div>
  )
}
