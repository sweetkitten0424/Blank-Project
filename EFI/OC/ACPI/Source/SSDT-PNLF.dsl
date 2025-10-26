/*
  Backlight control device for Intel iGPU
  Based on SSDT-PNLF (WhateverGreen backlight)
*/
DefinitionBlock ("", "SSDT", 2, "OC", "PNLF", 0x00000000)
{
    External (\_SB.PCI0.IGPU, DeviceObj)
    Scope (\_SB.PCI0.IGPU)
    {
        Device (PNLF)
        {
            Name (_HID, "APP0002")
            Name (_CID, "APP0002")
            Name (_UID, 0x0A)
            Name (_STA, 0x0B)
        }
    }
}