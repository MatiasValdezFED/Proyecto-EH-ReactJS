/** Banner con saludo sobre el video de fondo de las páginas de categoría (la home usa `home/Hero`). */
export default function CategoryBanner({ greeting }: { greeting: string }) {
  return (
    <div className="greetingContainer">
      <p className="greeting">{greeting}</p>
      <video className="video" muted autoPlay loop playsInline>
        <source src="/videos/lanas2.mp4" type="video/mp4" />
      </video>
      <div className="pageCover"></div>
    </div>
  );
}
