// src/elements/composites/FilePicker.ts
import type { ColorValue, ElementHandle } from '../../contracts.ts';
import { createButton } from '../basic/Button.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createSelect } from '../basic/Select.ts';
import { createSectionHeader } from '../containers/SectionHeader.ts';

export interface FilePickerOptions {
    label?: string;
    tooltip?: string;
    accept?: string;
    color?: ColorValue;
    loadLabel?: string;
    folderLabel?: string;
    detailNode?: HTMLElement;
    onFilePicked: (file: File) => void;
    onRequestFolder?: () => Promise<void> | void;
    onOptionSelected?: (key: string) => void;
}

export interface FilePickerHandle extends ElementHandle<HTMLDivElement> {
    setDropdownOptions(options: Record<string, string>, count: number): void;
    setDetailVisible(visible: boolean): void;
}

export function createFilePicker(options: FilePickerOptions): FilePickerHandle {
    const color = options.color ?? 'info';
    const containerElement = document.createElement('div');
    containerElement.className = 'ui-field ui-file-picker';
    setElementColor(containerElement, color);

    const hiddenFileInput = document.createElement('input');
    hiddenFileInput.type = 'file';
    if (options.accept) hiddenFileInput.accept = options.accept;
    hiddenFileInput.className = 'ui-hidden';

    const loadButton = createButton({
        label: options.loadLabel ?? 'LOAD FILE',
        icon: 'plus',
        size: 'sm',
        variant: 'accent',
        color,
        onClick: (): void => hiddenFileInput.click()
    });

    const trailingButtons: HTMLButtonElement[] = [loadButton];
    if (options.onRequestFolder) {
        trailingButtons.push(
            createButton({
                label: options.folderLabel ?? 'ATTACH FOLDER',
                size: 'sm',
                color,
                title: 'Attach local directory for quick selection',
                onClick: (): void => {
                    void options.onRequestFolder?.();
                }
            })
        );
    }

    const headerHandle = createSectionHeader({
        label: options.label ?? 'FILE SOURCE',
        tooltip: options.tooltip,
        trailingNodes: trailingButtons
    });

    const dropdownSlot = document.createElement('div');
    dropdownSlot.className = 'ui-hidden';

    const detailSlot = document.createElement('div');
    detailSlot.className = 'ui-hidden';
    if (options.detailNode) detailSlot.appendChild(options.detailNode);

    hiddenFileInput.addEventListener('change', (): void => {
        const pickedFile = hiddenFileInput.files?.[0];
        if (!pickedFile) return;
        options.onFilePicked(pickedFile);
        hiddenFileInput.value = '';
    });

    containerElement.addEventListener('dragover', (event: DragEvent): void => {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        containerElement.classList.add('is-drag-over');
    });
    containerElement.addEventListener('dragleave', (): void => {
        containerElement.classList.remove('is-drag-over');
    });
    containerElement.addEventListener('drop', (event: DragEvent): void => {
        event.preventDefault();
        event.stopPropagation();
        containerElement.classList.remove('is-drag-over');
        const droppedFile = event.dataTransfer?.files?.[0];
        if (droppedFile) options.onFilePicked(droppedFile);
    });

    containerElement.append(headerHandle.element, hiddenFileInput, dropdownSlot, detailSlot);

    return {
        element: containerElement,
        setDropdownOptions: (optionsMap: Record<string, string>, count: number): void => {
            dropdownSlot.replaceChildren();
            if (count <= 0) {
                dropdownSlot.classList.add('ui-hidden');
                return;
            }
            dropdownSlot.classList.remove('ui-hidden');
            dropdownSlot.appendChild(
                createSelect({
                    options: optionsMap,
                    value: '',
                    size: 'sm',
                    color,
                    onChange: (selectedKey: string): void => {
                        if (selectedKey) options.onOptionSelected?.(selectedKey);
                    }
                })
            );
        },
        setDetailVisible: (visible: boolean): void => {
            detailSlot.classList.toggle('ui-hidden', !visible);
        },
        dispose: (): void => {
            headerHandle.dispose();
            containerElement.remove();
        }
    };
}