import focus from "./focus.png";
import paint from "./paint.png";
import broadcast from "./broadcast.jpg";
import credits from "./credits.png";

// Each line specifies centre, maximum width and height, then optional tracking.
// Coordinates use the original artwork's proportions, independent of panel size.
export const titleCards = [
    { name: "Press", size: [720, 900], sample: "TRA\nIN\nSPOT\nTING" },
    {
        name: "Sprint", size: [720, 960], sample: "RUN\nLOLA\nRUN",
        rows: [[360, 263, 691, 216], [360, 480, 691, 180], [360, 697, 691, 216]],
    },
    {
        name: "Focus", src: focus, size: [640, 948], sample: "YOU CAN SEE\nEVERYTHING",
        rows: [[458, 834, 357, 50], [175, 887, 344, 48]],
        areas: [[274, 805, 366, 54], [0, 860, 354, 55]],
        matches: (r, g, b) => Math.min(r, g, b) > 240,
    },
    {
        name: "Paint", src: paint, size: [399, 501], sample: "LA\nBOLA\nNEGRA",
        rows: [[201, 75, 123, 50], [202, 134, 178, 52], [202, 193, 208, 51]],
        areas: [[126, 45, 152, 180]],
        matches: (r, g, b) => r > 120 && r - g > 28 && b > 60,
    },
    {
        name: "Sitcom", src: broadcast, size: [1206, 870], sample: "EVERYBODY\nLOVES\nRAYMOND",
        rows: [[297, 549, 448, 57, 3], [607, 615, 224, 56], [395, 699, 650, 98, 4]],
    },
    {
        name: "Credits", src: credits, size: [1057, 603], sample: "CREATED BY\nVINCE GILLIGAN\nAND\nPETER GOULD",
        rows: [[528, 298, 175, 18], [528, 333, 353, 30, 2], [528, 366, 60, 15], [528, 403, 294, 30, 2]],
        areas: [[364, 282, 323, 145]],
        matches: (r, g, b) => r > b + 16 && r > g + 6,
    },
];
