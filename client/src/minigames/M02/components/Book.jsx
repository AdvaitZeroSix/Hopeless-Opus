import RiddlePage from './RiddlePage';
import SpineSlots from './SpineSlots';

const PAGE_LAYERS = Array.from({ length: 5 });

export default function Book({ orientation, ...bookProps }) {
  return (
    <div className={`book book--${orientation}`}>
      <div className="book-shadow" />
      <div className="book-pages" />

      <div className="book-page-edge" aria-hidden="true">
        {PAGE_LAYERS.map((_, index) => <i key={index} />)}
      </div>

      <div className="book-cover">
        <div className="cover-frame">
          <RiddlePage {...bookProps} />
        </div>
      </div>

      <div className="book-spine">
        <SpineSlots {...bookProps} />
      </div>

      <div className="book-back" />
    </div>
  );
}
