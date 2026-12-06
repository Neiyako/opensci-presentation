/**
 * ECharts custom series that draws symmetric 95% uncertainty whiskers.
 * Data shape: [categoryIndex, value, low, high].
 */
export interface ErrorBarApi {
  value(index: number): number | string;
  coord(point: [number, number]): number[];
}

export function errorBarSeries(
  data: [number, number, number, number][],
  color: string,
  capHalfWidth = 7,
): Record<string, unknown> {
  return {
    type: 'custom',
    silent: true,
    tooltip: { show: false },
    z: 6,
    data,
    renderItem(
      _params: unknown,
      api: ErrorBarApi,
    ): Record<string, unknown> {
      const index = Number(api.value(0));
      const value = Number(api.value(1));
      const low = Number(api.value(2));
      const high = Number(api.value(3));
      const center = api.coord([index, value]);
      const pLow = api.coord([index, low]);
      const pHigh = api.coord([index, high]);
      const style = { stroke: color, lineWidth: 1, opacity: 0.85 };
      return {
        type: 'group',
        children: [
          {
            type: 'line',
            shape: { x1: center[0], y1: pLow[1], x2: center[0], y2: pHigh[1] },
            style,
          },
          {
            type: 'line',
            shape: {
              x1: center[0] - capHalfWidth,
              y1: pLow[1],
              x2: center[0] + capHalfWidth,
              y2: pLow[1],
            },
            style,
          },
          {
            type: 'line',
            shape: {
              x1: center[0] - capHalfWidth,
              y1: pHigh[1],
              x2: center[0] + capHalfWidth,
              y2: pHigh[1],
            },
            style,
          },
        ],
      };
    },
  };
}
