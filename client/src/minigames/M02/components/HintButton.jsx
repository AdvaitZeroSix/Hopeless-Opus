import { useState } from 'react';
import { createPortal } from 'react-dom';
import HintDialog from './HintDialog';

export default function HintButton({ riddle, unlocked, onUnlock, disabled }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const closeDialog = () => setIsDialogOpen(false);

  return (
    <>
      <button className="hint-button" type="button" onClick={() => setIsDialogOpen(true)} disabled={disabled}>
        Reveal a hint
      </button>

      {isDialogOpen && createPortal(
        <HintDialog
          riddle={riddle}
          unlocked={unlocked}
          onUnlock={onUnlock}
          onClose={closeDialog}
        />,
        document.body,
      )}
    </>
  );
}
