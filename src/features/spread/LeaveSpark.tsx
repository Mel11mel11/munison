import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { backend, type PublicSpark } from '../../lib/db';
import { PageHeader, Spinner, ErrorBox } from '../../components/ui';
import { SparkComposer } from './SparkComposer';
import { DISTRICT_BY_CODE, LANDMARK_BY_ID } from '../../lib/geo/places';

export function LeaveSpark() {
  const [params] = useSearchParams();
  const parentId = params.get('parent');
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const district = params.get('district');
  const landmark = params.get('landmark');
  const [parent, setParent] = useState<PublicSpark | null | undefined>(parentId ? undefined : null);

  useEffect(() => {
    if (!parentId) return;
    backend.getSpark(parentId).then(setParent).catch(() => setParent(null));
  }, [parentId]);

  const initialPlace =
    landmark && LANDMARK_BY_ID[landmark]
      ? { landmarkId: landmark, districtCode: null, point: LANDMARK_BY_ID[landmark].center }
      : district && DISTRICT_BY_CODE[district]
        ? { landmarkId: null, districtCode: district, point: DISTRICT_BY_CODE[district].center }
        : lat && lng
          ? { landmarkId: null, districtCode: null, point: [lat, lng] as [number, number] }
          : null;

  return (
    <div>
      <PageHeader back="/spread" kicker="Leave a Spark" title="Make Munich glow a little.">
        Record a positive act or moment on CityPulse. No proof needed, no app install for anyone else.
      </PageHeader>
      {parent === undefined ? (
        <Spinner />
      ) : parentId && parent === null ? (
        <ErrorBox message="The Spark that inspired you isn’t available any more. You can still leave a new one." />
      ) : null}
      {parent !== undefined && <SparkComposer parent={parent ? { id: parent.id, dna: parent.dna, text: parent.text } : null} initialPlace={initialPlace} />}
    </div>
  );
}
