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
          flex w-full cursor-pointer rounded-xl border p-3
          border-gray-300
          transition-colors
          data-[selected=true]:bg-success-500
          data-[selected=true]:border-success-500
        `,
        label: `
          text-sm
          data-[selected=true]:text-white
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
