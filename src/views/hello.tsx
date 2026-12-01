import { useToolInfo } from "@/helpers.js";

export default function Hello() {
  const { isPending, output } = useToolInfo<"hello-world">();

  if (isPending) {
    return <h1>Loading...</h1>;
  }

  return <h1>Hello {output.alteredName}</h1>;
}
