import type { Car } from '../shared/catalog'

export const CarIcon = ({ car, bg, className }: { car: Car; bg: string; className?: string }) => (
  <svg className={className} viewBox="0 0 160 62" aria-hidden="true">
    <path d={car.d} fill="currentColor" fillRule="evenodd" />
    {[car.x1, car.x2].map((x) => (
      <g key={x}>
        <circle cx={x} cy={car.y} r={car.r} fill="currentColor" stroke={bg} strokeWidth="4" paintOrder="stroke" />
        <circle cx={x} cy={car.y} r="3.8" fill={bg} />
      </g>
    ))}
  </svg>
)
