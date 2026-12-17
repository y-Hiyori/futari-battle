import othello from "./othello.js";
import hockey from "./hockey.js";
import shiritori from "./shiritori.js";
import tank from "./tank.js";
import flash from "./flash.js";
import four from "./four.js";
import land from "./land.js";
import wall from "./wall.js";
import tug from "./tug.js";
import dots from "./dots.js";
import bomb from "./bomb.js";
import number from "./number.js";
import ishin from "./ishin.js";
import hoi from "./hoi.js";
import balloon from "./balloon.js";
import color from "./color.js";
import odd from "./odd.js";
import fruit from "./fruit.js";
import memory from "./memory.js";
import relay from "./relay.js";
export const GROUPS = [
  ["みんなで盛り上がる", [shiritori, bomb, number, ishin, hoi, balloon]],
  ["スピード勝負", [hockey, flash, fruit, color, odd, land, tug]],
  ["じっくり考える", [othello, four, tank, memory, relay, wall, dots]],
];
export const GAMES = GROUPS.flatMap(([, g]) => g);
