declare module 'd3-geo' {
  export interface GeoProjection {
    scale(value: number): this;
    translate(point: [number, number]): this;
    fitExtent(extent: [[number, number], [number, number]], object: unknown): this;
    (coordinates: [number, number]): [number, number] | null;
  }
  export function geoNaturalEarth1(): GeoProjection;
  export function geoMercator(): GeoProjection;
  export function geoPath(projection?: GeoProjection): (object: unknown) => string | null;
}

declare module 'topojson-specification' {
  export interface GeometryCollection {
    type: 'GeometryCollection';
    geometries: unknown[];
  }
  export interface Topology<T = Record<string, GeometryCollection>> {
    type: 'Topology';
    objects: T;
  }
}

declare module 'topojson-client' {
  import type { Topology, GeometryCollection } from 'topojson-specification';
  export interface GeoFeature {
    id?: string | number;
    type: 'Feature';
    properties: Record<string, unknown> | null;
    geometry: unknown;
  }
  export interface GeoFeatureCollection {
    type: 'FeatureCollection';
    features: GeoFeature[];
  }
  export function feature(
    topology: Topology<Record<string, GeometryCollection>>,
    object: GeometryCollection
  ): GeoFeatureCollection;
}

declare module 'world-atlas/countries-110m.json' {
  const value: unknown;
  export default value;
}
