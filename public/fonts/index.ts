import localFont from "next/font/local";

export const iranYekan = localFont({
    src: [
        { path: "./IRANYekanBlackFaNum.ttf", weight: "900", style: "normal" },
        { path: "./IRANYekanBoldFaNum.ttf", weight: "700", style: "normal" },
        { path: "./IRANYekanExtraBlackFaNum.ttf", weight: "800", style: "normal" },
        { path: "./IRANYekanExtraBoldFaNum.ttf", weight: "600", style: "normal" },
        { path: "./IRANYekanMediumFaNum.ttf", weight: "500", style: "normal" },
        { path: "./IRANYekanRegularFaNum.ttf", weight: "400", style: "normal" },
    ],
    variable: "--font-iran-yekan",
    display: "swap",
    preload: false,
})
