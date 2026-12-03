interface WizardHeaderProps {
  title: string;
  step: number;
  totalSteps: number;
  subtitle: string;
}


export default function WizardHeader({
  title,
  step,
  totalSteps,
  subtitle,
}: WizardHeaderProps) {
  return (
    <div>
      <h1 className="text-5xl font-bold text-headline">{title}</h1>
      <p className="mt-2 text-gray-500">
        Step {step} of {totalSteps} · {subtitle}
      </p>
    </div>
  );
}
