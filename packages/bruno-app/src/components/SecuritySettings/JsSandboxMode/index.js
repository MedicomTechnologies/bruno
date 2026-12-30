import { useRef } from 'react';
import { IconShieldCheck } from '@tabler/icons';
import Popover from 'ui/Popover';
import StyledWrapper from './StyledWrapper';
import Tooltip from 'ui/Tooltip';

const JsSandboxMode = () => {
  const dropdownRef = useRef(null);

  const onDropdownCreate = (instance) => {
    dropdownRef.current = instance;
  };

  const handleKeyDown = (e) => {
    if (e && e.key === 'Escape') {
      dropdownRef.current?.hide();
    }
  };

  const triggerIcon = (
    <div>
      <Tooltip content="Safe Mode" place="bottom">
        <div className="sandbox-icon safe-mode" data-testid="sandbox-mode-selector">
          <IconShieldCheck size={14} strokeWidth={2} />
        </div>
      </Tooltip>
    </div>
  );

  return (
    <StyledWrapper className="flex" onKeyDown={handleKeyDown}>
      <Popover onCreate={onDropdownCreate} icon={triggerIcon} placement="bottom-start">
        <div className="sandbox-dropdown">
          <div className="sandbox-header">JavaScript Sandbox</div>
          <div
            className="sandbox-option safe-mode active"
            role="menuitemradio"
            aria-checked="true"
            data-testid="sandbox-mode-safe"
          >
            <div className="dropdown-label">
              <div className="sandbox-option-title">
                <IconShieldCheck size={24} strokeWidth={1.5} />
                Safe Mode
                <span className="recommended-badge">Recommended</span>
              </div>
              <div className="sandbox-option-description">
                JavaScript code is executed in a secure sandbox and cannot access your filesystem or execute system commands.
                Developer Mode is disabled in this build.
              </div>
            </div>
          </div>
        </div>
      </Popover>
    </StyledWrapper>
  );
};

export default JsSandboxMode;
