export const BRAND_TAGLINE = "Your own little anime universe.";

export function Brand() {
  return <>
    <img className="brand-mark" src={import.meta.env.BASE_URL + "icon.svg"} alt="" width="36" height="36" />
    <span className="brand-copy">
      <b>yojohan<i>.</i></b>
      <small lang="ja">四畳半</small>
    </span>
  </>;
}
