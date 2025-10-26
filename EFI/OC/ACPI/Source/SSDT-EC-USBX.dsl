/*
  Minimal Embedded Controller + USB power properties for laptops
  Based on Dortania's SSDT-EC-USBX
*/
DefinitionBlock ("", "SSDT", 2, "OC", "ECUSBX", 0x00000000)
{
    External (\_SB.PCI0, DeviceObj)

    Scope (\_SB.PCI0)
    {
        Device (EC)
        {
            Name (_HID, "PNP0C09")
            Name (_UID, 1)
        }
    }

    Device (USBX)
    {
        Name (_ADR, Zero)
        Method (_DSM, 4, NotSerialized)
        {
            If (!Arg2) { Return (Buffer (One) { 0x03 }) }
            Return (Package ()
            {
                "kUSBSleepPowerSupply", 2700,
                "kUSBSleepPortCurrentLimit", 2100,
                "kUSBWakePowerSupply", 2700,
                "kUSBWakePortCurrentLimit", 2100
            })
        }
    }
}