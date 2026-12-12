import { redirect } from "react-router";

export function loader() {
  return redirect("/review#review");
}

export default function UploadRedirect() {
  return null;
}
