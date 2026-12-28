import Placeholder from "../_ww/Placeholder";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";

export const metadata = {
  title: "About | WeatherWarden",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "about" }]} />} />
      <Placeholder />
    </>
  );
}
