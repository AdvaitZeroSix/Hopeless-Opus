import Book from './Book';

export default function BookScene(props) {
  return (
    <div className={`scene scene--${props.orientation}`}>
      <Book {...props} />
    </div>
  );
}
