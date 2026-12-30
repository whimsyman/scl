// Which of the plan's routes each handler has, by their place in the plan's list. Rooms are already built this way,
// so these stay put when the estimates change. Take a room out to have tools/room.mjs look for the best split again.
export const ROUTES = {
  "bungalow-shroom": [[0, 1], [2, 3, 4, 5, 6]],
  "bungalow-meth": [[0, 1, 2, 3], [4, 5, 6, 7, 8]],
  "barn-weed": [[0, 1, 2, 3], [4, 5, 6, 7, 8]],
  "barn-shroom": [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]],
  "barn-meth": [[0, 1], [2, 3, 4, 5, 6], [7, 8, 9, 10, 11], [12, 13, 14, 15, 16]],
  "barn-coke": [[0, 1, 2, 3], [4, 5, 6, 7, 8]],
  "docks-warehouse-weed": [[0, 1, 2], [3, 4, 5, 6], [7, 8]],
  "docks-warehouse-shroom": [[0, 1, 2], [3, 4, 5, 6], [7, 8, 9, 10]],
  "docks-warehouse-meth": [[1, 2, 3, 4, 9], [0, 5, 6, 7, 8], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19]],
  "docks-warehouse-coke": [[1, 2, 3, 4, 10], [5, 6, 7, 8, 9], [0, 11, 12, 13, 14]],
  "manor-weed": [[0, 1], [2, 3, 4, 5, 6], [7, 8]],
  "manor-shroom": [[0, 1, 2, 3], [4, 5, 6, 7, 8], [9, 10, 11]],
  "manor-meth": [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19]],
  "manor-coke": [[0, 1, 2, 3], [4, 5, 6, 7, 8], [9, 10, 11, 12]],
};
