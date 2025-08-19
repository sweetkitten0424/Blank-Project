using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SynergyClone.Models
{
    public class AttendanceRecord
    {
        public int Id { get; set; }

        public int StudentId { get; set; }

        [Required]
        public DateTime Date { get; set; }

        [Required]
        public AttendanceStatus Status { get; set; }

        [ForeignKey("StudentId")]
        public virtual Student Student { get; set; }
    }
}