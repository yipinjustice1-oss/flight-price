/* What each thing in the room says and links to. Shop pages were checked on 25 Dec 2026. */
export const AMAZON = "https://www.amazon.co.uk/", ARGOS = "https://www.argos.co.uk/browse/", DUNELM = "https://www.dunelm.com/", PRIMARK = "https://www.primark.com/en-gb/";
/* near: the pin in PLACES that the distance is measured to. */
export type ShopId = "argos" | "dunelm" | "primark";
export const SHOPS: Record<ShopId, { name: string; where: string; near?: string; hours: string }> = {
  argos: { name: "Argos", where: "Order online, collect in Sainsbury's Headingley, LS6\u00a02UE", near: "Sainsbury's", hours: "https://stores.sainsburys.co.uk/2222/leeds-headingley" },
  dunelm: { name: "Dunelm", where: "Whitehall Road, Holbeck, LS12\u00a01EF", near: "Dunelm", hours: DUNELM + "stores/leeds" },
  primark: { name: "Primark", where: "Albion Street, city centre, LS1\u00a05AT", hours: PRIMARK + "stores/leeds/albion-street" },
};
/* Each thing: text, then links to Amazon and to each shop. Where the two halls differ, "lupton" and "stmarks" add to or replace the shared part. */
export type Link = [string, string];
export interface Buy { text?: string; amazon?: Link[]; argos?: Link[]; dunelm?: Link[]; primark?: Link[] }
export type Hall = "lupton" | "stmarks";
export type ItemId = "bed" | "wardrobe" | "desk" | "shelves" | "board" | "bath" | "kitchen" | "window";
export interface RoomItem extends Buy { name: string; title?: string; lupton?: Buy; stmarks?: Buy }
export const ROOM_ITEMS: Record<ItemId, RoomItem> = {
  bed: {
    name: "Bed", title: "Bedding",
    lupton: {
      text: "Bedding isn't included. The bed is a single, so look for UK single, 90\u00a0×\u00a0190\u00a0cm.",
      amazon: [["Fitted sheets", "90-x-190-fitted-sheet/s?k=90+x+190+fitted+sheet"], ["Duvet covers", "single-duvet-cover-set/s?k=single+duvet+cover+set"], ["Duvets and pillows", "single-bed-duvet-pillow/s?k=single+bed+duvet+and+pillow"], ["Mattress covers", "single-bed-mattress-covers/s?k=single+bed+mattress+covers"]],
      argos: [["Duvet covers", "home-and-furniture/bedding/duvet-cover-sets/c:29474/bed-size:single/"]],
      dunelm: [["White set, £15.40 on 25 Dec", "product/non-iron-white-bedding-bundle-single-1000203563"], ["All single bedding", "category/home-and-furniture/bedding/all-bedding?sizes=single"]],
      primark: [["Duvet covers", "c/home/bedroom/duvet-covers-and-sets"]],
    },
    stmarks: {
      text: "Bedding isn't included. The bed is a 4ft small double, 120\u00a0×\u00a0190\u00a0cm. Single sheets won't fit.",
      amazon: [["Fitted sheets", "small-double-bed-fitted-sheet/s?k=small+double+bed+fitted+sheet"], ["Duvet covers", "small-double-duvet-covers/s?k=small+double+duvet+covers"], ["Duvets", "small-double-duvet-4ft/s?k=small+double+duvet+4ft"], ["Mattress covers", "small-double-mattress-protector/s?k=small+double+mattress+protector"]],
      argos: [["Fitted sheets", "home-and-furniture/bedding/bed-sheets/c:29476/bed-size:small-double/"]],
      dunelm: [["Small double bedding", "category/home-and-furniture/bedding/all-bedding?sizes=small-double"]],
    },
  },
  wardrobe: {
    name: "Wardrobe",
    lupton: { text: "Comes with the room. Hangers aren't on the university's list, and a laundry bag helps, because the washing machines are in a separate laundry room." },
    stmarks: { text: "Comes with the room. Hangers aren't on the university's list. The washing machine is in your shared kitchen." },
    amazon: [["Hangers", "clothes-hangers/s?k=clothes+hangers"], ["Laundry baskets", "Laundry-Baskets/s?k=Laundry+Baskets"]],
    argos: [["Hangers", "home-and-garden/laundry-and-cleaning/clothes-hangers/c:789419/"]],
    dunelm: [["Hangers", "category/home-and-furniture/storage/clothes-storage?product-type=clothes-hangers"]],
    primark: [["Hangers and laundry baskets", "c/home/home-furnishings/storage-and-accessories"]],
  },
  desk: {
    name: "Desk",
    lupton: { text: "The desk, chair and a waste bin come with the room. Leeds' photos also show a lamp fixed to the wall, so check yours before you buy one. UK sockets take the same three-pin plugs as Singapore." },
    stmarks: { text: "The desk, chair and a waste bin come with the room. A lamp and an extension lead aren't on the university's list. UK sockets take the same three-pin plugs as Singapore." },
    amazon: [["Extension leads", "plug-extension-usb/s?k=plug+extension+with+usb"], ["Desk lamps", "desk-lamp/s?k=desk+lamp"]],
    argos: [["Extension leads", "garden-and-diy/extension-leads-and-cable-reels/c:29659/sockets:4/"], ["Desk lamps", "home-and-furniture/lighting/table-lamps/c:29803/type:desk-lamps/"]],
    dunelm: [["Desk lamps", "category/lighting/table-and-desk-lamps?product-type=desk-lamps"]],
  },
  shelves: {
    name: "Shelves",
    lupton: { text: "Shelves and a bedside unit come with the room. Boxes keep small things tidy on the open shelves." },
    stmarks: { text: "Shelves, cupboards and a bedside unit come with the room. Boxes keep small things tidy inside." },
    amazon: [["Storage boxes", "cube-storage-box/s?k=cube+storage+box"]],
    argos: [["Boxes and baskets", "home-and-furniture/storage-and-organisation/decorative-baskets-and-boxes/c:1000060/"]],
    dunelm: [["Boxes with lids", "category/home-and-furniture/storage/storage-boxes-and-baskets?product-type=storage-boxes-baskets-with-lids"]],
    primark: [["Boxes and baskets", "c/home/home-furnishings/storage-and-accessories/boxes-and-baskets"]],
  },
  board: { name: "Noticeboard", text: "Comes with the room. Pins aren't on the university's list.", amazon: [["Pins for a noticeboard", "drawing-pins-notice-board/s?k=drawing+pins+for+notice+board"]] },
  bath: {
    name: "Bathroom",
    lupton: { text: "The shower and toilet are shared with 4 others. Towels aren't included, and a caddy carries your things there and back.", amazon: [["Towels", "towel-set/s?k=towel+set"], ["Shower caddies", "portable-shower-caddy-basket/s?k=portable+shower+caddy+basket"]] },
    stmarks: { text: "Your own shower, toilet and basin, with a mirror and a shelf. Towels aren't included.", amazon: [["Towels", "towel-set/s?k=towel+set"], ["Bath mats", "non-slip-bath-mat/s?k=non-slip+bath+mat"]] },
    argos: [["Towels", "home-and-furniture/bath-towels-and-mats/bath-towels/c:29546/"]],
    dunelm: [["Towels", "category/home-and-furniture/bathroom/towels"]],
    primark: [["Towels", "c/home/bathroom/towels"]],
  },
  kitchen: {
    name: "Kitchen",
    text: "The shared kitchen has a cooker, microwave, fridge/freezer, kettle and iron. Pans, plates, cutlery and utensils aren't included.",
    amazon: [["Kitchen starter packs", "student-kitchen-starter-pack/s?k=student+kitchen+starter+pack"], ["Pans", "saucepan-set/s?k=saucepan+set"], ["Dinner sets for one", "dinner-set-1/s?k=dinner+set+for+1"], ["Cutlery for one", "knife-fork-spoon-set-1/s?k=knife+fork+spoon+set+for+1"]],
    argos: [["Pans", "home-and-furniture/cookware/pan-sets/c:29734/"], ["Plates and bowls", "home-and-furniture/tableware/plates-and-bowls/dinnerware-and-dinner-sets/c:29743/"]],
    dunelm: [["Pans and utensils pack, £14.50 on 25 Dec", "product/kitchen-starter-pack-1000290387"], ["Pans", "category/home-and-furniture/cook-and-dine/cooking/pots-and-pans/pan-sets"]],
  },
  window: { name: "Window", text: "Curtains and carpet come with the room, so there's nothing to buy here." },
};
