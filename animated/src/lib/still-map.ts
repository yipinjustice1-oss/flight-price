/* Only for the private preview, which can't load the live map: eight still pictures of the OpenStreetMap streets, from tools/streets.html. */
type Box = [[number, number], [number, number]];
export const STILL_MAP: { bounds: Box; pieces: { url: string; bounds: Box }[] } = {
  bounds: [[53.7868986, -1.6005063], [53.8325109, -1.5455747]],
  pieces: [
    { url: "./streets/0.webp", bounds: [[53.8211124, -1.6005063], [53.8325109, -1.5730405]] },
    { url: "./streets/1.webp", bounds: [[53.8211124, -1.5730405], [53.8325109, -1.5455747]] },
    { url: "./streets/2.webp", bounds: [[53.8097109, -1.6005063], [53.8211124, -1.5730405]] },
    { url: "./streets/3.webp", bounds: [[53.8097109, -1.5730405], [53.8211124, -1.5455747]] },
    { url: "./streets/4.webp", bounds: [[53.7983063, -1.6005063], [53.8097109, -1.5730405]] },
    { url: "./streets/5.webp", bounds: [[53.7983063, -1.5730405], [53.8097109, -1.5455747]] },
    { url: "./streets/6.webp", bounds: [[53.7868986, -1.6005063], [53.7983063, -1.5730405]] },
    { url: "./streets/7.webp", bounds: [[53.7868986, -1.5730405], [53.7983063, -1.5455747]] },
  ],
};
