import { Radio } from "@heroui/radio";

type Props = {
  value: string;
  text: string;
};

const RehashRadio = ({ value, text }: Props) => {
  return (
    <Radio
      value={value}
      classNames={{
        base: `
          flex w-full min-h-11 cursor-pointer items-center rounded-xl border p-3
          bg-surface border-line text-content
          transition-colors
          data-[selected=true]:bg-accent
          data-[selected=true]:border-accent
        `,
        label: `
          text-sm text-content
          data-[selected=true]:text-on-accent data-[selected=true]:font-semibold
        `,
        control: `
          hidden
        `
      }}
    >
      {text}
    </Radio>
  );
};

export default RehashRadio;
